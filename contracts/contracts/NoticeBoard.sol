// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract NoticeBoard {
    uint256 public constant BASE_FEE = 0.001 ether;
    uint256 public constant FEE_PER_DAY = 0.0005 ether;

    struct Notice {
        address poster;
        string title;
        string body;
        string tag;
        uint256 expiresAt;
        uint256 paid;
        uint256 createdAt;
    }

    Notice[] public notices;
    mapping(address => uint256[]) private myNotices;

    function feeFor(uint256 days_) public pure returns (uint256) {
        return BASE_FEE + FEE_PER_DAY * days_;
    }

    function post(string calldata title, string calldata body, string calldata tag, uint256 durationDays) external payable returns (uint256) {
        require(msg.value >= feeFor(durationDays), "Insufficient fee");
        uint256 id = notices.length;
        notices.push(Notice(msg.sender, title, body, tag, block.timestamp + durationDays * 1 days, msg.value, block.timestamp));
        myNotices[msg.sender].push(id);
        return id;
    }

    function getActive(uint256 count) external view returns (Notice[] memory) {
        uint256 total = notices.length;
        uint256 found = 0;
        for (uint256 i = 0; i < total; i++) if (block.timestamp < notices[i].expiresAt) found++;
        uint256 n = found < count ? found : count;
        Notice[] memory result = new Notice[](n);
        uint256 idx = 0;
        for (uint256 i = total; i > 0 && idx < n; i--) {
            if (block.timestamp < notices[i-1].expiresAt) result[idx++] = notices[i-1];
        }
        return result;
    }

    function getMyNotices() external view returns (uint256[] memory) { return myNotices[msg.sender]; }
    function totalNotices() external view returns (uint256) { return notices.length; }
}
